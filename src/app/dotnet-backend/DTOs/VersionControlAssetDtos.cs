using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    public class VersionControlAssetDto
    {
        public Guid Id { get; set; }
        public string DeliverableId { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string AssetType { get; set; } = string.Empty;
        public string? CurrentVersionId { get; set; }
        public Dictionary<string, object>? Metadata { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
    }

    public class CreateVersionControlAssetDto
    {
        public string DeliverableId { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string AssetType { get; set; } = string.Empty;
        public Dictionary<string, object>? Metadata { get; set; }
    }

    public class UpdateVersionControlAssetDto
    {
        public string? Name { get; set; }
        public string? CurrentVersionId { get; set; }
        public Dictionary<string, object>? Metadata { get; set; }
    }
}
