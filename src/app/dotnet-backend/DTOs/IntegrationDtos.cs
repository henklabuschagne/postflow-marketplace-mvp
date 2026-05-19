using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    public class CreateIntegrationDto
    {
        public Guid ProjectId { get; set; }
        public string IntegrationType { get; set; } = string.Empty; // dropbox, google_drive, frame_io, etc.
        public string? AccessToken { get; set; }
        public string? RefreshToken { get; set; }
        public Dictionary<string, string>? Settings { get; set; }
    }

    public class UpdateIntegrationDto
    {
        public string? AccessToken { get; set; }
        public string? RefreshToken { get; set; }
        public Dictionary<string, string>? Settings { get; set; }
        public bool? IsActive { get; set; }
    }

    public class IntegrationDto
    {
        public Guid Id { get; set; }
        public Guid ProjectId { get; set; }
        public string IntegrationType { get; set; } = string.Empty;
        public bool IsActive { get; set; }
        public Dictionary<string, string>? Settings { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? LastSyncedAt { get; set; }
    }
}
