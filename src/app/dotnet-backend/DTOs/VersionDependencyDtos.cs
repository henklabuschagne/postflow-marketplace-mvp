using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    public class VersionDependencyDto
    {
        public Guid Id { get; set; }
        public string VersionId { get; set; } = string.Empty;
        public string DependsOnVersionId { get; set; } = string.Empty;
        public string DependencyType { get; set; } = "requires";
        public bool IsDismissed { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class CreateVersionDependencyDto
    {
        public string VersionId { get; set; } = string.Empty;
        public string DependsOnVersionId { get; set; } = string.Empty;
        public string DependencyType { get; set; } = "requires";
    }

    public class VersionDependencyGraphDto
    {
        public string DeliverableId { get; set; } = string.Empty;
        public List<VersionDependencyDto> Dependencies { get; set; } = new();
        public List<string> TopologicalOrder { get; set; } = new();
    }

    public class InvalidationResultDto
    {
        public string VersionId { get; set; } = string.Empty;
        public List<string> InvalidatedVersions { get; set; } = new();
        public int Count { get; set; }
    }

    public class ImpactPreviewDto
    {
        public string VersionId { get; set; } = string.Empty;
        public List<string> DirectDependents { get; set; } = new();
        public List<string> TransitiveDependents { get; set; } = new();
        public int TotalAffected { get; set; }
    }
}
