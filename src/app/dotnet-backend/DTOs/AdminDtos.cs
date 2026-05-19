using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    // ============================================
    // Super Admin DTOs
    // ============================================

    public class PlatformSettingsDto
    {
        public Guid Id { get; set; }
        public string SettingKey { get; set; } = string.Empty;
        public string? SettingValue { get; set; }
        public string Category { get; set; } = string.Empty;
        public string? Description { get; set; }
        public bool IsPublic { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
    }

    public class CreatePlatformSettingDto
    {
        public string SettingKey { get; set; } = string.Empty;
        public string? SettingValue { get; set; }
        public string Category { get; set; } = string.Empty;
        public string? Description { get; set; }
        public bool IsPublic { get; set; } = false;
    }

    public class UpdatePlatformSettingDto
    {
        public string? SettingValue { get; set; }
        public string? Description { get; set; }
    }

    public class FeatureFlagDto
    {
        public Guid Id { get; set; }
        public string FlagKey { get; set; } = string.Empty;
        public string FlagName { get; set; } = string.Empty;
        public string? Description { get; set; }
        public bool IsEnabled { get; set; }
        public int RolloutPercentage { get; set; }
        public List<string>? TargetTiers { get; set; }
        public List<Guid>? TargetCompanies { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
    }

    public class UpdateFeatureFlagDto
    {
        public bool? IsEnabled { get; set; }
        public string? Description { get; set; }
        public int? RolloutPercentage { get; set; }
        public List<string>? TargetTiers { get; set; }
        public List<Guid>? TargetCompanies { get; set; }
    }

    public class ToggleFeatureFlagDto
    {
        public bool Enabled { get; set; }
    }

    public class PlatformStatsDto
    {
        public int TotalCompanies { get; set; }
        public int TotalUsers { get; set; }
        public int TotalProjects { get; set; }
        public int ActiveProjects { get; set; }
        public int ActiveSubscriptions { get; set; }
        public decimal TotalRevenue { get; set; }
        public decimal Mrr { get; set; }
        public decimal Arr { get; set; }
        public decimal Revenue30d { get; set; }
        public long StorageUsed { get; set; }
    }

    public class PlatformMetricsDto
    {
        public Guid Id { get; set; }
        public DateTime MetricDate { get; set; }
        public string MetricKey { get; set; } = string.Empty;
        public decimal MetricValue { get; set; }
        public string? MetricMetadata { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class RecordMetricDto
    {
        public string MetricKey { get; set; } = string.Empty;
        public decimal MetricValue { get; set; }
        public Dictionary<string, object>? Metadata { get; set; }
    }

    public class SuspendCompanyDto
    {
        public string Reason { get; set; } = string.Empty;
    }

    public class CompanyListDto
    {
        public List<CompanyAdminDto>? Companies { get; set; }
        public int TotalCount { get; set; }
        public int Page { get; set; }
        public int PageSize { get; set; }
    }

    public class CompanyAdminDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Domain { get; set; }
        public bool IsActive { get; set; }
        public string? SuspensionReason { get; set; }
        public Guid CreatedBy { get; set; }
        public string? OwnerName { get; set; }
        public string? OwnerEmail { get; set; }
        public int TotalUsers { get; set; }
        public int TotalProjects { get; set; }
        public int ActiveProjects { get; set; }
        public string? SubscriptionTier { get; set; }
        public bool? SubscriptionActive { get; set; }
        public DateTime? SubscriptionEndsAt { get; set; }
        public decimal TotalStorageGb { get; set; }
        public decimal MonthlyRevenue { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }

    public class UserAdminDto
    {
        public Guid Id { get; set; }
        public string Email { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string GlobalRole { get; set; } = string.Empty;
        public bool IsActive { get; set; }
        public bool EmailConfirmed { get; set; }
        public Guid? CompanyId { get; set; }
        public string? CompanyName { get; set; }
        public DateTime? LastLoginAt { get; set; }
        public int LoginCount { get; set; }
        public int ProjectsCreated { get; set; }
        public int FilesUploaded { get; set; }
        public int CommentsMade { get; set; }
        public decimal TotalStorageUsedGb { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class SystemAuditLogDto
    {
        public Guid Id { get; set; }
        public Guid AdminUserId { get; set; }
        public string AdminUserName { get; set; } = string.Empty;
        public string Action { get; set; } = string.Empty;
        public string? ResourceType { get; set; }
        public string? ResourceId { get; set; }
        public string? Changes { get; set; }
        public string? IpAddress { get; set; }
        public string? UserAgent { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class SuperAdminConfigDto
    {
        public Guid Id { get; set; }
        public Guid UserId { get; set; }
        public string AppName { get; set; } = "PostFlow";
        public string? ContactEmail { get; set; }
        public string? SupportUrl { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
    }

    public class UpdateSuperAdminConfigDto
    {
        public string? AppName { get; set; }
        public string? ContactEmail { get; set; }
        public string? SupportUrl { get; set; }
    }

    public class CompanyDto
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Domain { get; set; }
        public bool IsActive { get; set; }
        public string? SuspensionReason { get; set; }
        public int TotalUsers { get; set; }
        public int TotalProjects { get; set; }
        public string SubscriptionTier { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }
}