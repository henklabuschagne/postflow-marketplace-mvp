using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    public class ChangeRequestDto
    {
        public Guid Id { get; set; }
        public string TaskId { get; set; } = string.Empty;
        public string TaskName { get; set; } = string.Empty;
        public string RequestedBy { get; set; } = string.Empty;
        public string ChangeType { get; set; } = string.Empty;
        public string Reason { get; set; } = string.Empty;
        public Dictionary<string, object>? ProposedChanges { get; set; }
        public string Status { get; set; } = "pending";
        public string? ReviewedBy { get; set; }
        public DateTime? ReviewedAt { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class CreateChangeRequestDto
    {
        public string TaskId { get; set; } = string.Empty;
        public string TaskName { get; set; } = string.Empty;
        public string ChangeType { get; set; } = string.Empty;
        public string Reason { get; set; } = string.Empty;
        public Dictionary<string, object>? ProposedChanges { get; set; }
    }

    public class UpdateChangeRequestStatusDto
    {
        public string Status { get; set; } = string.Empty; // 'approved', 'rejected'
        public string? ReviewedBy { get; set; }
    }
}
