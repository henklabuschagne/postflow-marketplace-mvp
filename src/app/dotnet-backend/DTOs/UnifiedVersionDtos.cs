using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    public class UnifiedVersionDto
    {
        public Guid Id { get; set; }
        public string DeliverableId { get; set; } = string.Empty;
        public string? ProjectId { get; set; }
        public int VersionNumber { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string Status { get; set; } = "draft";
        public string? FileUrl { get; set; }
        public string? ThumbnailUrl { get; set; }
        public long? FileSize { get; set; }
        public string? MediaType { get; set; }
        public decimal? DurationSeconds { get; set; }
        public string? Resolution { get; set; }
        public decimal? FrameRate { get; set; }
        public string? Codec { get; set; }
        // NOTE: CreatedBy is a display name string, NOT a Guid.
        // The adapter layer resolves Guid -> name for API responses.
        public string CreatedBy { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
    }

    public class CreateUnifiedVersionDto
    {
        public string DeliverableId { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string? FileUrl { get; set; }
        public string? ThumbnailUrl { get; set; }
        public long? FileSize { get; set; }
        public string? MediaType { get; set; }
    }

    public class UpdateUnifiedVersionDto
    {
        public string? Name { get; set; }
        public string? Description { get; set; }
        public string? Status { get; set; }
        public string? FileUrl { get; set; }
        public string? ThumbnailUrl { get; set; }
    }
}
