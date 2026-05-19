using System;

namespace PostFlow.API.DTOs
{
    public class UserAvailabilityDto
    {
        public Guid Id { get; set; }
        public string UserId { get; set; } = string.Empty;
        public string UserName { get; set; } = string.Empty;
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public string Type { get; set; } = string.Empty; // 'vacation', 'sick', 'partial', 'unavailable'
        public string? Notes { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class CreateUserAvailabilityDto
    {
        public string UserId { get; set; } = string.Empty;
        public string UserName { get; set; } = string.Empty;
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public string Type { get; set; } = string.Empty;
        public string? Notes { get; set; }
    }
}
