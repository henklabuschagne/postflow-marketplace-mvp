using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    public class ShareLinkDto
    {
        public Guid Id { get; set; }
        public string VersionId { get; set; } = string.Empty;
        public string? DeliverableId { get; set; }
        public string? ProjectId { get; set; }
        public string Token { get; set; } = string.Empty;
        public string Url { get; set; } = string.Empty;
        public ShareLinkPermissionsDto? Permissions { get; set; }
        public bool HasPassword { get; set; }
        public DateTime? ExpiresAt { get; set; }
        public int? MaxViews { get; set; }
        public int ViewCount { get; set; }
        public bool IsActive { get; set; }
        public string CreatedBy { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
    }

    public class ShareLinkPermissionsDto
    {
        public bool CanComment { get; set; } = true;
        public bool CanDownload { get; set; } = false;
        public bool CanApprove { get; set; } = false;
        public bool WatermarkEnabled { get; set; } = false;
    }

    public class CreateShareLinkDto
    {
        public string VersionId { get; set; } = string.Empty;
        public string? DeliverableId { get; set; }
        public string? ProjectId { get; set; }
        public ShareLinkPermissionsDto? Permissions { get; set; }
        public string? Password { get; set; }
        public DateTime? ExpiresAt { get; set; }
        public int? MaxViews { get; set; }
    }

    public class UpdateShareLinkDto
    {
        public Guid LinkId { get; set; }
        public bool? IsActive { get; set; }
        public DateTime? ExpiresAt { get; set; }
        public int? MaxViews { get; set; }
        public ShareLinkPermissionsDto? Permissions { get; set; }
        public string? Password { get; set; }
    }

    public class ShareLinkAnalyticsDto
    {
        public Guid LinkId { get; set; }
        public int TotalViews { get; set; }
        public int UniqueViewers { get; set; }
        public List<ShareLinkAccessDto> AccessLog { get; set; } = new();
    }

    public class ShareLinkAccessDto
    {
        public DateTime AccessedAt { get; set; }
        public string? AccessedBy { get; set; }
        public string? IpAddress { get; set; }
    }

    public class ClientReviewSessionDto
    {
        public Guid Id { get; set; }
        public Guid ShareLinkId { get; set; }
        public string ReviewerName { get; set; } = string.Empty;
        public string? ReviewerEmail { get; set; }
        public string Status { get; set; } = "in_progress";
        public string? OverallDecision { get; set; }
        public string? GeneralNotes { get; set; }
        public DateTime StartedAt { get; set; }
        public DateTime? CompletedAt { get; set; }
    }
}
