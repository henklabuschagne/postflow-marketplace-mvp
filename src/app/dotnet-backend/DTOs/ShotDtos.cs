using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    public class CreateShotDto
    {
        public string ShotCode { get; set; } = string.Empty;
        public string ShotName { get; set; } = string.Empty;
        public string SequenceName { get; set; } = string.Empty;
        public string SceneNumber { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public int? DurationFrames { get; set; }
        public int? FrameIn { get; set; }                          // CCR-004 fix: frame range start
        public int? FrameOut { get; set; }                         // CCR-004 fix: frame range end
        public decimal FrameRate { get; set; } = 24.0m;
        public string Priority { get; set; } = "normal";
        public string Complexity { get; set; } = "medium";
        public DateTime? DueDate { get; set; }
        public int SequenceOrder { get; set; } = 0;
        public string Notes { get; set; } = string.Empty;
        public List<CreateShotDepartmentDto> Departments { get; set; } = new();
    }

    public class CreateShotDepartmentDto
    {
        public string Department { get; set; } = string.Empty;
        public Guid? AssignedTo { get; set; }
    }

    public class UpdateShotDto
    {
        public string? ShotName { get; set; }
        public string? Description { get; set; }
        public string? Priority { get; set; }
        public string? Status { get; set; }
        public DateTime? DueDate { get; set; }
        public string? Notes { get; set; }
    }

    public class ShotDto
    {
        public Guid Id { get; set; }
        public Guid ProjectId { get; set; }
        public string ShotCode { get; set; } = string.Empty;
        public string ShotName { get; set; } = string.Empty;
        public string SequenceName { get; set; } = string.Empty;
        public string SceneNumber { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public int? DurationFrames { get; set; }
        public int? FrameIn { get; set; }                          // CCR-004 fix: frame range start
        public int? FrameOut { get; set; }                         // CCR-004 fix: frame range end
        public decimal FrameRate { get; set; }
        public string Priority { get; set; } = string.Empty;
        public string Complexity { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public DateTime? DueDate { get; set; }
        public int SequenceOrder { get; set; }
        public string Notes { get; set; } = string.Empty;
        public Guid CreatedBy { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
        
        public UserDto? CreatedByUser { get; set; }
        public List<ShotDepartmentDto>? Departments { get; set; }
        public List<ShotFileDto>? Files { get; set; }
        public List<ShotTagDto>? Tags { get; set; }
    }

    public class ShotDepartmentDto
    {
        public Guid Id { get; set; }
        public Guid ShotId { get; set; }
        public string Department { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public Guid? AssignedTo { get; set; }
        public Guid? CurrentVersionId { get; set; }
        public Guid? ApprovedVersionId { get; set; }
        public List<string>? Dependencies { get; set; }
        public DateTime? StartedAt { get; set; }
        public DateTime? CompletedAt { get; set; }
        public UserDto? AssignedUser { get; set; }
    }

    public class UpdateShotDepartmentDto
    {
        public string? Status { get; set; }
        public Guid? AssignedTo { get; set; }
        public Guid? CurrentVersionId { get; set; }
        public Guid? ApprovedVersionId { get; set; }
    }

    public class ShotFileDto
    {
        public Guid Id { get; set; }
        public Guid ShotId { get; set; }
        public Guid FileId { get; set; }
        public string FileType { get; set; } = string.Empty;
        public bool IsCurrent { get; set; }
        public string FileName { get; set; } = string.Empty;
        public string? ThumbnailUrl { get; set; }
    }

    public class ShotTagDto
    {
        public Guid Id { get; set; }
        public string Tag { get; set; } = string.Empty;
        public string Color { get; set; } = string.Empty;
    }

    public class ShotStatsDto
    {
        public int Total { get; set; }
        public Dictionary<string, int>? ByStatus { get; set; }
        public Dictionary<string, int>? ByPriority { get; set; }
        public Dictionary<string, int>? BySequence { get; set; }
        public Dictionary<string, DepartmentStatsDto>? ByDepartment { get; set; }
        public int CompletionPercent { get; set; }
    }

    public class DepartmentStatsDto
    {
        public int Total { get; set; }
        public int NotStarted { get; set; }
        public int InProgress { get; set; }
        public int Review { get; set; }
        public int Approved { get; set; }
        public int Blocked { get; set; }
    }

    public class BulkCreateShotsDto
    {
        public List<CreateShotDto> Shots { get; set; } = new();
    }
}