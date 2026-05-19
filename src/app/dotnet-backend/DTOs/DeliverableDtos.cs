using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    public class CreateDeliverableDto
    {
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string? Thumbnail { get; set; }
        public List<string>? Workflows { get; set; }
        public Dictionary<string, object>? Metadata { get; set; }
        public int? OrderIndex { get; set; }
    }

    public class UpdateDeliverableDto
    {
        public string? Name { get; set; }
        public string? Status { get; set; }
        public string? Description { get; set; }
        public string? Thumbnail { get; set; }
        public List<string>? Workflows { get; set; }
        public Dictionary<string, object>? Metadata { get; set; }
        public int? OrderIndex { get; set; }
    }

    public class DeliverableDto
    {
        public Guid Id { get; set; }
        public Guid ProjectId { get; set; }
        public string? OrganizationId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string Status { get; set; } = "active";
        public string? Thumbnail { get; set; }
        public List<string>? Workflows { get; set; }
        public Dictionary<string, object>? Metadata { get; set; }
        public int OrderIndex { get; set; }
        public string? CreatedBy { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
    }
}
