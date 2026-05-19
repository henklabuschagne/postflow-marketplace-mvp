using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    // Request DTOs
    public class CreateProjectDto
    {
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string? PosterUrl { get; set; }
        public string ProjectType { get; set; } = string.Empty; // 'movie', 'episode', 'music_video', 'album', 'song'
        public string Status { get; set; } = "planning";
        
        // Encrypted fields
        public string? EncryptedDEK { get; set; }
        public string? ClientNameCiphertext { get; set; }
        public string? ClientNameIV { get; set; }
        public string? BudgetCiphertext { get; set; }
        public string? BudgetIV { get; set; }
        public string? NotesCiphertext { get; set; }
        public string? NotesIV { get; set; }
        public string? Salt { get; set; }
        
        // Project type specific
        public Dictionary<string, object>? Metadata { get; set; }
    }

    public class UpdateProjectDto
    {
        public string? Title { get; set; }
        public string? Description { get; set; }
        public string? PosterUrl { get; set; }
        public string? Status { get; set; }
        public Dictionary<string, object>? Metadata { get; set; }
    }

    // Response DTOs
    public class ProjectDto
    {
        public Guid Id { get; set; }
        public Guid CompanyId { get; set; }
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string? PosterUrl { get; set; }
        public string Type { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        
        // Encrypted fields
        public string? EncryptedDEK { get; set; }
        public string? ClientNameCiphertext { get; set; }
        public string? ClientNameIV { get; set; }
        public string? BudgetCiphertext { get; set; }
        public string? BudgetIV { get; set; }
        public string? NotesCiphertext { get; set; }
        public string? NotesIV { get; set; }
        public string? Salt { get; set; }
        
        public Guid CreatedBy { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
        
        // Metadata
        public Dictionary<string, object>? Metadata { get; set; }
        
        // User's role and permissions
        public string? UserRole { get; set; }
        public Dictionary<string, bool>? UserPermissions { get; set; }
        
        // Related data
        public UserDto? CreatedByUser { get; set; }
        public List<ProjectMemberDto>? Members { get; set; }
    }

    public class ProjectMemberDto
    {
        public Guid Id { get; set; }
        public Guid ProjectId { get; set; }
        public Guid UserId { get; set; }
        public string Role { get; set; } = string.Empty;
        public Dictionary<string, bool>? Permissions { get; set; }
        public bool InvitationAccepted { get; set; }
        public string? InvitationToken { get; set; }
        public DateTime InvitedAt { get; set; }
        public DateTime? JoinedAt { get; set; }
        public UserDto? User { get; set; }
    }

    public class InviteProjectMemberDto
    {
        public Guid ProjectId { get; set; }
        public string Email { get; set; } = string.Empty;
        public string Role { get; set; } = string.Empty;
        public Dictionary<string, bool>? Permissions { get; set; }
    }

    public class UpdateProjectMemberDto
    {
        public string? Role { get; set; }
        public Dictionary<string, bool>? Permissions { get; set; }
    }

    public class ProjectStatsDto
    {
        public int TotalProjects { get; set; }
        public Dictionary<string, int>? ByStatus { get; set; }
        public Dictionary<string, int>? ByType { get; set; }
        public int ActiveReviews { get; set; }
        public int PendingApprovals { get; set; }
        public int OpenIssues { get; set; }
    }

    public class UserDto
    {
        public Guid Id { get; set; }
        public string Email { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string? AvatarUrl { get; set; }
        public string GlobalRole { get; set; } = string.Empty;
        public DateTime? CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
        public Guid? CompanyId { get; set; }
    }

    public class UpdateUserDto
    {
        public string? FullName { get; set; }
        public string? AvatarUrl { get; set; }
        public string? Password { get; set; } // For password updates
    }
}