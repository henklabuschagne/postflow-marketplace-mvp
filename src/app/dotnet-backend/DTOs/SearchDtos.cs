using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    // ============================================
    // Global Search DTOs
    // ============================================

    public class SearchResultDto
    {
        public string EntityType { get; set; } = string.Empty;
        public Guid EntityId { get; set; }
        public Guid? ProjectId { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Content { get; set; } = string.Empty;
        public Dictionary<string, object>? Metadata { get; set; }
        public float Rank { get; set; }
    }

    public class SearchResultItemDto
    {
        public string EntityType { get; set; } = string.Empty;
        public Guid EntityId { get; set; }
        public Guid? ProjectId { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Content { get; set; } = string.Empty;
        public Dictionary<string, object>? Metadata { get; set; }
        public float Rank { get; set; }
    }

    public class SearchRequestDto
    {
        public string Query { get; set; } = string.Empty;
        public List<string>? EntityTypes { get; set; }
        public Guid? ProjectId { get; set; }
        public int Limit { get; set; } = 50;
    }

    public class UpdateSearchIndexDto
    {
        public string EntityType { get; set; } = string.Empty;
        public Guid EntityId { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Content { get; set; } = string.Empty;
        public Dictionary<string, object>? Metadata { get; set; }
    }

    public class SearchResultsDto
    {
        public List<SearchResultDto>? Results { get; set; }
        public int TotalCount { get; set; }
        public string Query { get; set; } = string.Empty;
    }
}