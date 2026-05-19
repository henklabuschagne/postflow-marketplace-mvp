using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    // ============================================
    // Storage Browser DTOs
    // ============================================

    public class StorageProviderDto
    {
        public Guid Id { get; set; }
        public Guid CompanyId { get; set; }
        public string ProviderType { get; set; } = string.Empty;
        public string DisplayName { get; set; } = string.Empty;
        public string ProviderName { get; set; } = string.Empty;  // legacy alias for DisplayName
        public Dictionary<string, object>? Credentials { get; set; }
        public Dictionary<string, object>? Config { get; set; }
        public bool IsActive { get; set; }
        public bool IsConnected { get; set; }
        public bool IsDefault { get; set; }
        public long UsedStorageBytes { get; set; }
        public long TotalStorageBytes { get; set; }
        public DateTime? LastSyncAt { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
        public Guid? CreatedBy { get; set; }
    }

    public class CreateStorageProviderDto
    {
        public string ProviderType { get; set; } = string.Empty;
        public string DisplayName { get; set; } = string.Empty;
        public string ProviderName { get; set; } = string.Empty;
        public Dictionary<string, object>? Credentials { get; set; }
        public Dictionary<string, object>? Config { get; set; }
    }

    public class UpdateStorageProviderDto
    {
        public string? DisplayName { get; set; }
        public string? ProviderName { get; set; }
        public bool? IsDefault { get; set; }
        public bool? IsActive { get; set; }
        public Dictionary<string, object>? Credentials { get; set; }
        public Dictionary<string, object>? Config { get; set; }
    }

    public class StorageItemDto
    {
        public string Id { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty; // "file" or "folder"
        public string? Path { get; set; }
        public long Size { get; set; }
        public string? ExternalId { get; set; }
        public string? Provider { get; set; }
        public string? MimeType { get; set; }
        public DateTime? ModifiedAt { get; set; }
        public DateTime? CreatedAt { get; set; }
        public string? ThumbnailUrl { get; set; }
        public string? DownloadUrl { get; set; }
        public Dictionary<string, object>? Metadata { get; set; }
    }

    public class StorageBreadcrumbDto
    {
        public string Name { get; set; } = string.Empty;
        public string Path { get; set; } = string.Empty;
    }

    public class BrowseStorageResponseDto
    {
        public List<StorageItemDto>? Items { get; set; }
        public List<StorageBreadcrumbDto>? Breadcrumbs { get; set; }
        public string CurrentPath { get; set; } = string.Empty;
    }

    public class CreateFolderDto
    {
        public string Path { get; set; } = string.Empty;
        public string FolderName { get; set; } = string.Empty;
    }

    public class OAuthUrlResponseDto
    {
        public string AuthUrl { get; set; } = string.Empty;
    }

    public class OAuthCallbackDto
    {
        public string Code { get; set; } = string.Empty;
        public string State { get; set; } = string.Empty;
    }

    public class TestProviderResponseDto
    {
        public bool Success { get; set; }
        public string Message { get; set; } = string.Empty;
    }

    public class TestProviderResultDto
    {
        public bool Success { get; set; }
        public string Message { get; set; } = string.Empty;
        public Dictionary<string, object>? Details { get; set; }
    }

    public class StorageConnectionDto
    {
        public Guid Id { get; set; }
        public Guid UserId { get; set; }
        public string ProviderType { get; set; } = string.Empty;
        public string DisplayName { get; set; } = string.Empty;
        public string ProviderName { get; set; } = string.Empty;  // legacy alias
        public bool IsConnected { get; set; }
        public bool IsDefault { get; set; }
        public long UsedStorageBytes { get; set; }
        public long TotalStorageBytes { get; set; }
        public DateTime? LastSyncAt { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class ConnectStorageDto
    {
        public string ProviderType { get; set; } = string.Empty;
        public string? DisplayName { get; set; }
        public string ProviderName { get; set; } = string.Empty;  // legacy alias
        public Dictionary<string, object>? Credentials { get; set; }
    }
}