using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    public class CreateQCTemplateDto
    {
        public string Name { get; set; } = string.Empty;
        public string Category { get; set; } = "general";
        public List<ChecklistItemDto> ChecklistItems { get; set; } = new();
        public Dictionary<string, string> AutoChecks { get; set; } = new();
        public bool IsDefault { get; set; } = false;
    }

    public class ChecklistItemDto
    {
        public string Name { get; set; } = string.Empty;
        public string Category { get; set; } = string.Empty;
        public string CheckType { get; set; } = "manual";
        public string ExpectedValue { get; set; } = string.Empty;
    }

    public class QCTemplateDto
    {
        public Guid Id { get; set; }
        public Guid ProjectId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Category { get; set; } = string.Empty;
        public List<ChecklistItemDto>? ChecklistItems { get; set; }
        public Dictionary<string, string>? AutoChecks { get; set; }
        public bool IsDefault { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class CreateQCSessionDto
    {
        public Guid? TemplateId { get; set; }
        public Guid? ShotId { get; set; }
        public Guid? FileId { get; set; }
        public Guid? VersionId { get; set; }
        public Guid? ReviewSessionId { get; set; }
        public string Title { get; set; } = string.Empty;
        public string QCType { get; set; } = "standard";
        public string Priority { get; set; } = "normal";
        public Guid? AssignedTo { get; set; }
    }

    public class QCSessionDto
    {
        public Guid Id { get; set; }
        public Guid ProjectId { get; set; }
        public Guid? TemplateId { get; set; }
        public Guid? ShotId { get; set; }
        public Guid? FileId { get; set; }
        public Guid? VersionId { get; set; }
        public string Title { get; set; } = string.Empty;
        public string QCType { get; set; } = string.Empty;
        public string Priority { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public Guid? AssignedTo { get; set; }
        public Guid CreatedBy { get; set; }
        public DateTime? CompletedAt { get; set; }
        public DateTime CreatedAt { get; set; }
        
        public UserDto? CreatedByUser { get; set; }
        public UserDto? AssignedUser { get; set; }
        public QCTemplateDto? Template { get; set; }
        public List<QCChecklistItemDto>? ChecklistItems { get; set; }
        public List<QCIssueDto>? Issues { get; set; }
    }

    public class QCChecklistItemDto
    {
        public Guid Id { get; set; }
        public Guid SessionId { get; set; }
        public string ItemName { get; set; } = string.Empty;
        public string ItemCategory { get; set; } = string.Empty;
        public string CheckType { get; set; } = string.Empty;
        public string ExpectedValue { get; set; } = string.Empty;
        public string ActualValue { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public string? Notes { get; set; }
        public int SequenceOrder { get; set; }
        public Guid? CheckedBy { get; set; }
        public DateTime? CheckedAt { get; set; }
    }

    public class UpdateQCChecklistItemDto
    {
        public string? Status { get; set; }
        public string? Notes { get; set; }
        public string? ActualValue { get; set; }
    }

    public class CreateQCIssueDto
    {
        public string IssueType { get; set; } = string.Empty;
        public string Severity { get; set; } = "minor";
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string? Timecode { get; set; }
        public int? FrameNumber { get; set; }
        public string? ScreenshotUrl { get; set; }
        public Guid? AssignedTo { get; set; }
    }

    public class QCIssueDto
    {
        public Guid Id { get; set; }
        public Guid SessionId { get; set; }
        public string IssueType { get; set; } = string.Empty;
        public string Severity { get; set; } = string.Empty;
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string? Timecode { get; set; }
        public int? FrameNumber { get; set; }
        public string? ScreenshotUrl { get; set; }
        public string Status { get; set; } = string.Empty;
        public Guid? AssignedTo { get; set; }
        public Guid ReportedBy { get; set; }
        public Guid? ResolvedBy { get; set; }
        public DateTime? ResolvedAt { get; set; }
        public DateTime CreatedAt { get; set; }
        
        public UserDto? ReportedUser { get; set; }
        public UserDto? AssignedUser { get; set; }
        public UserDto? ResolvedUser { get; set; }
    }

    public class QCStatsDto
    {
        public int TotalSessions { get; set; }
        public Dictionary<string, int>? ByStatus { get; set; }
        public Dictionary<string, int>? ByType { get; set; }
        public QCIssueStatsDto? Issues { get; set; }
    }

    public class QCIssueStatsDto
    {
        public int Total { get; set; }
        public int Open { get; set; }
        public int Resolved { get; set; }
        public Dictionary<string, int>? BySeverity { get; set; }
    }
}
