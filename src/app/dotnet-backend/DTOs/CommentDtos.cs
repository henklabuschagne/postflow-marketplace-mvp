using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    public class CreateCommentDto
    {
        public Guid? FileId { get; set; }
        public string? Content { get; set; }
        public string? AuthorName { get; set; }
        public string? Timecode { get; set; }
        public int? FrameNumber { get; set; }
        public string? CommentText { get; set; }
        public object? AnnotationData { get; set; } // Drawing/markup data as JSON
        public Guid? ParentCommentId { get; set; }
        public string? StemId { get; set; } // For audio multi-track
    }

    public class UpdateCommentDto
    {
        public string? CommentText { get; set; }
        public object? AnnotationData { get; set; }
    }

    public class CommentDto
    {
        // ─── Frontend Mapping Notes ─────────────────────────────────
        // The frontend StoreComment type uses different field names:
        //   CommentText  → StoreComment.message
        //   UserId (Guid)→ StoreComment.author (display name via embedded User)
        //   CreatedAt    → StoreComment.timestamp
        //   IsResolved   → StoreComment.resolved + StoreComment.status
        // Use /lib/api/adapters.ts → adaptComment() when migrating to real API.
        // ─────────────────────────────────────────────────────────────

        public Guid Id { get; set; }
        public Guid FileId { get; set; }
        public Guid UserId { get; set; }
        public Guid? ParentCommentId { get; set; }
        public string? Timecode { get; set; }
        public int? FrameNumber { get; set; }
        public string? CommentText { get; set; }
        public object? AnnotationData { get; set; }
        public string? StemId { get; set; }
        public bool IsResolved { get; set; }
        public Guid? ResolvedBy { get; set; }
        public DateTime? ResolvedAt { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
        
        public UserDto? User { get; set; }
        public List<CommentDto>? Replies { get; set; }
    }
}