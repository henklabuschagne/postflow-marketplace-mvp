using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    // ============================================
    // File Comparison DTOs
    // ============================================

    public class FileComparisonDto
    {
        public Guid Id { get; set; }
        public Guid ProjectId { get; set; }
        public Guid FileId { get; set; }
        public Guid Version1Id { get; set; }
        public Guid Version2Id { get; set; }
        public string ComparisonType { get; set; } = string.Empty;
        public Dictionary<string, object>? DiffData { get; set; }
        public Guid CreatedBy { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class CreateComparisonDto
    {
        public Guid ProjectId { get; set; }
        public Guid FileId { get; set; }
        public Guid Version1Id { get; set; }
        public Guid Version2Id { get; set; }
        public string ComparisonType { get; set; } = "full"; // "visual", "metadata", "full"
    }

    public class CompareVersionsDto
    {
        public Guid FileId { get; set; }
        public Guid Version1Id { get; set; }
        public Guid Version2Id { get; set; }
        public string ComparisonType { get; set; } = "full";
    }

    public class ComparisonDiffDto
    {
        public VersionInfoDto? Version1 { get; set; }
        public VersionInfoDto? Version2 { get; set; }
        public List<DifferenceDto>? Differences { get; set; }
        public List<VisualChangeDto>? VisualChanges { get; set; }
    }

    public class VersionInfoDto
    {
        public Guid Id { get; set; }
        public int VersionNumber { get; set; }
        public Dictionary<string, object>? Metadata { get; set; }
    }

    public class DifferenceDto
    {
        public string Field { get; set; } = string.Empty;
        public object? Value1 { get; set; }
        public object? Value2 { get; set; }
        public string Type { get; set; } = string.Empty; // "added", "removed", "modified"
    }

    public class VisualChangeDto
    {
        public string Type { get; set; } = string.Empty;
        public LocationDto? Location { get; set; }
    }

    public class LocationDto
    {
        public int X { get; set; }
        public int Y { get; set; }
        public int Width { get; set; }
        public int Height { get; set; }
    }

    public class VisualDiffRequestDto
    {
        public Guid Version1Id { get; set; }
        public Guid Version2Id { get; set; }
    }

    public class VisualDiffResponseDto
    {
        public string DiffImageUrl { get; set; } = string.Empty;
        public SideBySideUrlsDto? SideBySideUrls { get; set; }
        public List<VisualChangeDto>? Changes { get; set; }
    }

    public class SideBySideUrlsDto
    {
        public string Version1 { get; set; } = string.Empty;
        public string Version2 { get; set; } = string.Empty;
    }
}