using System;

namespace PostFlow.API.DTOs
{
    public class LogActivityDto
    {
        public Guid ProjectId { get; set; }
        public string EntityType { get; set; } = string.Empty;
        public Guid EntityId { get; set; }
        public string Action { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string? Metadata { get; set; }
    }
}
