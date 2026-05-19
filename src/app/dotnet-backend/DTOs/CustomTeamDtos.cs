using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    public class CustomTeamDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Color { get; set; } = "#6B7280";
        public string? Department { get; set; }
        public List<CustomTeamMemberDto>? Members { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
    }

    public class CustomTeamMemberDto
    {
        public string Id { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string Role { get; set; } = string.Empty;
        public string? Avatar { get; set; }
    }

    public class CreateCustomTeamDto
    {
        public string Name { get; set; } = string.Empty;
        public string Color { get; set; } = "#6B7280";
        public string? Department { get; set; }
        public List<CustomTeamMemberDto>? Members { get; set; }
    }
}
