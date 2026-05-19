using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    public class DashboardStatsDto
    {
        public DashboardProjectStatsDto Projects { get; set; }
        public ShotStatsDto Shots { get; set; }
        public ReviewStatsDto Reviews { get; set; }
        public QCStatsDto QC { get; set; }
        public ApprovalStatsDto Approvals { get; set; }
        public TeamStatsDto Team { get; set; }
        public List<RecentActivityDto> RecentActivity { get; set; }
        public List<UpcomingDeadlineDto> UpcomingDeadlines { get; set; }
    }

    public class DashboardProjectStatsDto
    {
        public int Total { get; set; }
        public Dictionary<string, int> ByStatus { get; set; }
        public Dictionary<string, int> ByType { get; set; }
    }

    public class TeamStatsDto
    {
        public int TotalMembers { get; set; }
        public int OnlineNow { get; set; }
        public List<TeamMemberActivityDto> TopContributors { get; set; }
    }

    public class TeamMemberActivityDto
    {
        public UserDto User { get; set; }
        public int ActivityCount { get; set; }
        public DateTime LastActive { get; set; }
    }

    public class RecentActivityDto
    {
        public Guid Id { get; set; }
        public string EntityType { get; set; }
        public Guid EntityId { get; set; }
        public string Action { get; set; }
        public string Description { get; set; }
        public Guid UserId { get; set; }
        public UserDto User { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class UpcomingDeadlineDto
    {
        public Guid Id { get; set; }
        public string Type { get; set; } // 'shot', 'review', 'qc', 'approval'
        public string Title { get; set; }
        public DateTime DueDate { get; set; }
        public string Status { get; set; }
        public int DaysUntilDue { get; set; }
    }

    public class ProjectHealthDto
    {
        public int HealthScore { get; set; } // 0-100
        public List<HealthIndicatorDto> Indicators { get; set; }
        public List<string> Risks { get; set; }
        public List<string> Recommendations { get; set; }
    }

    public class HealthIndicatorDto
    {
        public string Name { get; set; }
        public int Score { get; set; }
        public string Status { get; set; } // 'good', 'warning', 'critical'
        public string Description { get; set; }
    }

    public class OwnerDashboardDto
    {
        public CompanyStatsDto Company { get; set; }
        public List<ProjectSummaryDto> Projects { get; set; }
        public BillingStatusDto Billing { get; set; }
        public List<RecentActivityDto> RecentActivity { get; set; }
    }

    public class CompanyStatsDto
    {
        public int TotalProjects { get; set; }
        public int TotalUsers { get; set; }
        public int ActiveProjects { get; set; }
        public long StorageUsed { get; set; }
    }

    public class ProjectSummaryDto
    {
        public Guid Id { get; set; }
        public string Title { get; set; }
        public string Type { get; set; }
        public string Status { get; set; }
        public int TotalShots { get; set; }
        public int CompletedShots { get; set; }
        public int OpenIssues { get; set; }
        public int PendingReviews { get; set; }
        public DateTime? DueDate { get; set; }
        public DateTime UpdatedAt { get; set; }
    }
}