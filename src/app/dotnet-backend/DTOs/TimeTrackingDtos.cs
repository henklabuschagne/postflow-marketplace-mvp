using System;

namespace PostFlow.API.DTOs
{
    public class CreateTimeEntryDto
    {
        public Guid ProjectId { get; set; }
        public Guid? ShotId { get; set; }
        public string TaskType { get; set; } = string.Empty; // editing, color, vfx, etc.
        public DateTime StartTime { get; set; }
        public DateTime? EndTime { get; set; }
        public int? DurationMinutes { get; set; }
        public string? Notes { get; set; }
    }

    public class UpdateTimeEntryDto
    {
        public DateTime? StartTime { get; set; }
        public DateTime? EndTime { get; set; }
        public int? DurationMinutes { get; set; }
        public string? Notes { get; set; }
    }

    public class TimeEntryDto
    {
        public Guid Id { get; set; }
        public Guid ProjectId { get; set; }
        public Guid UserId { get; set; }
        public string UserName { get; set; } = string.Empty;
        public Guid? ShotId { get; set; }
        public string? ShotName { get; set; }
        public string TaskType { get; set; } = string.Empty;
        public DateTime StartTime { get; set; }
        public DateTime? EndTime { get; set; }
        public int DurationMinutes { get; set; }
        public string? Notes { get; set; }
        public DateTime CreatedAt { get; set; }
    }
}
