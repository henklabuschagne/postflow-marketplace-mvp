using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    // ============================================
    // Notification DTOs
    // ============================================

    public class NotificationDto
    {
        public Guid Id { get; set; }
        public Guid UserId { get; set; }
        public string Type { get; set; } = string.Empty;
        public string Title { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
        public string EntityType { get; set; } = string.Empty;
        public Guid? EntityId { get; set; }
        public Guid? ProjectId { get; set; }
        public string? Link { get; set; }
        public bool IsRead { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? ReadAt { get; set; }
        // NOTE: No Metadata field — frontend AppNotification spec forbids metadata.
        // Extra context must be embedded in the Message string.
    }

    public class CreateNotificationDto
    {
        public Guid UserId { get; set; }
        public string Type { get; set; } = string.Empty;
        public string Title { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
        public string EntityType { get; set; } = string.Empty;
        public Guid? EntityId { get; set; }
        public Guid? ProjectId { get; set; }
        public string? Link { get; set; }
    }

    public class MarkNotificationsReadDto
    {
        public List<Guid>? NotificationIds { get; set; }
    }

    public class NotificationPreferencesDto
    {
        public Guid Id { get; set; }
        public Guid UserId { get; set; }
        public bool EmailNotifications { get; set; }
        public bool PushNotifications { get; set; }
        public bool CommentNotifications { get; set; }
        public bool MentionNotifications { get; set; }
        public bool ReviewNotifications { get; set; }
        public bool QcNotifications { get; set; }
        public bool ApprovalNotifications { get; set; }
        public bool SystemNotifications { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
    }

    public class UpdateNotificationPreferencesDto
    {
        public bool? EmailNotifications { get; set; }
        public bool? PushNotifications { get; set; }
        public bool? CommentNotifications { get; set; }
        public bool? MentionNotifications { get; set; }
        public bool? ReviewNotifications { get; set; }
        public bool? QcNotifications { get; set; }
        public bool? ApprovalNotifications { get; set; }
        public bool? SystemNotifications { get; set; }
    }

    public class UnreadCountDto
    {
        public int Count { get; set; }
    }
}