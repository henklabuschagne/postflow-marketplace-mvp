using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    public class CollaborationSessionDto
    {
        public Guid Id { get; set; }
        public Guid ProjectId { get; set; }
        public Guid? FileId { get; set; }
        public Guid? ShotId { get; set; }
        public string SessionType { get; set; }
        public string Status { get; set; }
        public DateTime? ScheduledAt { get; set; }
        public DateTime? StartedAt { get; set; }
        public DateTime? EndedAt { get; set; }
        public Guid HostUserId { get; set; }
        public UserDto HostUser { get; set; }
        public List<CollaborationParticipantDto> Participants { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class CreateCollaborationSessionDto
    {
        public Guid? FileId { get; set; }
        public Guid? ShotId { get; set; }
        public string SessionType { get; set; } = "review";
        public DateTime? ScheduledAt { get; set; }
        public List<Guid> ParticipantIds { get; set; }
    }

    public class CollaborationParticipantDto
    {
        public Guid Id { get; set; }
        public Guid SessionId { get; set; }
        public Guid UserId { get; set; }
        public string Role { get; set; }
        public bool IsPresent { get; set; }
        public DateTime? JoinedAt { get; set; }
        public DateTime? LeftAt { get; set; }
        public UserDto User { get; set; }
    }

    public class UserPresenceDto
    {
        public Guid UserId { get; set; }
        public Guid ProjectId { get; set; }
        public string Status { get; set; }
        public Guid? CurrentFileId { get; set; }
        public string CurrentTimecode { get; set; }
        public object CursorPosition { get; set; }
        public DateTime LastSeen { get; set; }
        public UserDto User { get; set; }
    }

    public class UpdatePresenceDto
    {
        public string Status { get; set; }
        public Guid? CurrentFileId { get; set; }
        public string CurrentTimecode { get; set; }
        public object CursorPosition { get; set; }
    }

    public class AnnotationDto
    {
        public Guid Id { get; set; }
        public Guid SessionId { get; set; }
        public Guid UserId { get; set; }
        public string AnnotationType { get; set; }
        public string Timecode { get; set; }
        public object DrawingData { get; set; }
        public string Color { get; set; }
        public DateTime CreatedAt { get; set; }
        public UserDto User { get; set; }
    }

    public class CreateAnnotationDto
    {
        public string AnnotationType { get; set; }
        public string Timecode { get; set; }
        public object DrawingData { get; set; }
        public string Color { get; set; }
    }
}
