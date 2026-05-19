using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    public class ChatDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Type { get; set; } = "direct";
        public string? ProjectId { get; set; }
        public string? DeliverableId { get; set; }
        public List<string>? Participants { get; set; }
        public string? CreatedBy { get; set; }
        public bool IsMuted { get; set; }
        public bool IsPinned { get; set; }
        public DateTime? LastMessageAt { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
    }

    public class CreateChatDto
    {
        public string Name { get; set; } = string.Empty;
        public string Type { get; set; } = "direct";
        public string? ProjectId { get; set; }
        public string? DeliverableId { get; set; }
        public List<string>? Participants { get; set; }
    }

    public class UpdateChatDto
    {
        public string? Name { get; set; }
        public bool? IsMuted { get; set; }
        public bool? IsPinned { get; set; }
        public List<string>? Participants { get; set; }
    }

    public class MessageDto
    {
        public Guid Id { get; set; }
        public Guid ChatId { get; set; }
        public string SenderId { get; set; } = string.Empty;
        public string SenderName { get; set; } = string.Empty;
        public string? SenderAvatar { get; set; }
        public string Content { get; set; } = string.Empty;
        public string Type { get; set; } = "text";
        public string? ReplyTo { get; set; }
        public List<string>? Mentions { get; set; }
        public List<string>? ReadBy { get; set; }
        public List<object>? Reactions { get; set; }
        public object? TaskAction { get; set; }
        public object? ApprovalAction { get; set; }
        public object? DeadlineAction { get; set; }
        public object? CommentLinkAction { get; set; }
        public bool IsEdited { get; set; }
        public bool IsDeleted { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
    }

    public class SendMessageDto
    {
        public Guid ChatId { get; set; }
        public string Content { get; set; } = string.Empty;
        public string? Type { get; set; }
        public string? ReplyTo { get; set; }
        public List<string>? Mentions { get; set; }
        public object? TaskAction { get; set; }
        public object? ApprovalAction { get; set; }
        public object? DeadlineAction { get; set; }
        public object? CommentLinkAction { get; set; }
    }

    public class UpdateMessageDto
    {
        public string? Content { get; set; }
        public bool? IsDeleted { get; set; }
    }
}
