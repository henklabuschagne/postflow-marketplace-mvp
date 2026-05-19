using System;

namespace PostFlow.API.DTOs
{
    public class GenerateClientLinkDto
    {
        public Guid ProjectId { get; set; }
        public string? ClientEmail { get; set; }
        public string? ClientName { get; set; }
        public int ExpirationDays { get; set; } = 30;
        public bool AllowComments { get; set; } = true;
        public bool AllowDownloads { get; set; } = false;
    }

    public class ClientLinkDto
    {
        public Guid Id { get; set; }
        public Guid ProjectId { get; set; }
        public string Token { get; set; } = string.Empty;
        public string? ClientEmail { get; set; }
        public string? ClientName { get; set; }
        public bool AllowComments { get; set; }
        public bool AllowDownloads { get; set; }
        public DateTime ExpiresAt { get; set; }
        public DateTime CreatedAt { get; set; }
        public bool IsActive { get; set; }
    }
}
