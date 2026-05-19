using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    public class DomainEventDto
    {
        public Guid Id { get; set; }
        public string EventType { get; set; } = string.Empty;
        public string EntityType { get; set; } = string.Empty;
        public string EntityId { get; set; } = string.Empty;
        public string? ActorId { get; set; }
        public string? ActorName { get; set; }
        public string? ProjectId { get; set; }
        public string? DeliverableId { get; set; }
        public Dictionary<string, object>? Payload { get; set; }
        public Dictionary<string, object>? Metadata { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class EventFilterDto
    {
        public string? EntityType { get; set; }
        public string? EntityId { get; set; }
        public string? EventType { get; set; }
        public string? ProjectId { get; set; }
        public string? ActorId { get; set; }
        public DateTime? Since { get; set; }
        public DateTime? Until { get; set; }
        public int Limit { get; set; } = 100;
        public int Offset { get; set; } = 0;
    }

    public class EventSubscriptionDto
    {
        public Guid Id { get; set; }
        public string UserId { get; set; } = string.Empty;
        public List<string> EventTypes { get; set; } = new();
        public Dictionary<string, object>? EntityFilter { get; set; }
        public string? WebhookUrl { get; set; }
        public bool IsActive { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class CreateEventSubscriptionDto
    {
        public List<string> EventTypes { get; set; } = new();
        public Dictionary<string, object>? EntityFilter { get; set; }
        public string? WebhookUrl { get; set; }
    }

    public class EventStatsDto
    {
        public int TotalEvents { get; set; }
        public Dictionary<string, int> ByType { get; set; } = new();
        public Dictionary<string, int> ByEntity { get; set; } = new();
        public int EventsLast24h { get; set; }
        public int EventsLast7d { get; set; }
    }

    public class UserPresenceDto
    {
        public string UserId { get; set; } = string.Empty;
        public string UserName { get; set; } = string.Empty;
        public string? AvatarUrl { get; set; }
        public string Status { get; set; } = "online";
        public string? CurrentPage { get; set; }
        public string? CurrentProjectId { get; set; }
        public DateTime LastSeen { get; set; }
    }
}
