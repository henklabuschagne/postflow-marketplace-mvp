using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    // ── Episodes ──────────────────────────────────────────────────────

    public class EpisodeDto
    {
        public Guid Id { get; set; }
        public Guid ProjectId { get; set; }
        public string Name { get; set; } = string.Empty;
        public int EpisodeNumber { get; set; }
        public string? Description { get; set; }
        public string Status { get; set; } = "not_started";
        public DateTime? AirDate { get; set; }
        public decimal? DurationMinutes { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
        public List<SequenceDto>? Sequences { get; set; }
    }

    public class CreateEpisodeDto
    {
        public Guid ProjectId { get; set; }
        public string Name { get; set; } = string.Empty;
        public int EpisodeNumber { get; set; }
        public string? Description { get; set; }
        public DateTime? AirDate { get; set; }
        public decimal? DurationMinutes { get; set; }
    }

    public class UpdateEpisodeDto
    {
        public string? Name { get; set; }
        public string? Description { get; set; }
        public string? Status { get; set; }
        public DateTime? AirDate { get; set; }
        public decimal? DurationMinutes { get; set; }
    }

    // ── Sequences ─────────────────────────────────────────────────────

    public class SequenceDto
    {
        public Guid Id { get; set; }
        public Guid EpisodeId { get; set; }
        public string Name { get; set; } = string.Empty;
        public int SequenceNumber { get; set; }
        public string? Description { get; set; }
        public string Status { get; set; } = "not_started";
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
    }

    public class CreateSequenceDto
    {
        public Guid EpisodeId { get; set; }
        public string Name { get; set; } = string.Empty;
        public int SequenceNumber { get; set; }
        public string? Description { get; set; }
    }

    public class UpdateSequenceDto
    {
        public string? Name { get; set; }
        public string? Description { get; set; }
        public string? Status { get; set; }
    }
}
