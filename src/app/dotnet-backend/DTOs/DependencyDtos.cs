using System;

namespace PostFlow.API.DTOs
{
    public class CreateDependencyDto
    {
        public Guid ProjectId { get; set; }
        public Guid DependentShotId { get; set; }
        public Guid DependsOnShotId { get; set; }
        public string DependencyType { get; set; } = "finish_to_start";
        public string? Notes { get; set; }
    }

    public class UpdateDependencyDto
    {
        public string? DependencyType { get; set; }
        public string? Notes { get; set; }
    }

    public class DependencyDto
    {
        public Guid Id { get; set; }
        public Guid ProjectId { get; set; }
        public Guid DependentShotId { get; set; }
        public Guid DependsOnShotId { get; set; }
        public string DependencyType { get; set; } = string.Empty;
        public string? Notes { get; set; }
        public DateTime CreatedAt { get; set; }
    }
}
