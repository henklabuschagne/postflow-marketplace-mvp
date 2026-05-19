using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    public class CreateTeamDto
    {
        public string Name { get; set; } = string.Empty;
        public string Department { get; set; } = string.Empty;
        public string? Description { get; set; }
    }

    public class UpdateTeamDto
    {
        public string? Name { get; set; }
        public string? Department { get; set; }
        public string? Description { get; set; }
    }

    public class TeamDto
    {
        public Guid Id { get; set; }
        public Guid ProjectId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Department { get; set; } = string.Empty;
        public string? Description { get; set; }
        public DateTime CreatedAt { get; set; }
        public List<TeamMemberDto>? Members { get; set; }
    }

    public class TeamMemberDto
    {
        public Guid Id { get; set; }
        public Guid TeamId { get; set; }
        public Guid UserId { get; set; }
        public string Role { get; set; } = string.Empty;
        public DateTime JoinedAt { get; set; }
        public UserDto? User { get; set; }
    }

    public class AddTeamMemberDto
    {
        public Guid UserId { get; set; }
        public string Role { get; set; } = string.Empty;
    }
}
