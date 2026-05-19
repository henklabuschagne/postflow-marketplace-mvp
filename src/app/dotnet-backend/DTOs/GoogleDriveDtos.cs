using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    public class GoogleDriveAuthRequestDto
    {
        public string UserId { get; set; } = string.Empty;
    }

    public class GoogleDriveAuthCallbackDto
    {
        public string? Code { get; set; }
        public string? State { get; set; }
        public string? Error { get; set; }
    }

    public class GoogleDriveAuthResponseDto
    {
        public Guid ConnectionId { get; set; }
        public string ProviderName { get; set; } = string.Empty;
        public bool IsConnected { get; set; }
        public DateTime? ExpiresAt { get; set; }
        public string? Message { get; set; }
    }

    public class LinkGoogleDriveFileDto
    {
        public string ProjectId { get; set; } = string.Empty;
        public string VersionId { get; set; } = string.Empty;
        public string GoogleDriveFileId { get; set; } = string.Empty;
        public string UserId { get; set; } = string.Empty;
    }

    public class GoogleDriveFileDto
    {
        public Guid FileId { get; set; }
        public string ExternalFileId { get; set; } = string.Empty;
        public string FileName { get; set; } = string.Empty;
        public string FileType { get; set; } = string.Empty;
        public string? MimeType { get; set; }
        public long? FileSize { get; set; }
        public int? Duration { get; set; }
        public string? ThumbnailUrl { get; set; }
        public string? WebViewLink { get; set; }
        public string? StreamingUrl { get; set; }
        public DateTime CreatedDate { get; set; }
    }

    public class GoogleDriveBrowseFileDto
    {
        public string FileId { get; set; } = string.Empty;
        public string FileName { get; set; } = string.Empty;
        public string FileType { get; set; } = string.Empty;
        public string? MimeType { get; set; }
        public long? FileSize { get; set; }
        public int? Duration { get; set; }
        public string? ThumbnailUrl { get; set; }
        public string? WebViewLink { get; set; }
        public string? StreamingUrl { get; set; }
        public DateTime CreatedDate { get; set; }
        public bool IsFolder { get; set; }
    }

    public class VersionFilesDto
    {
        public string VersionId { get; set; } = string.Empty;
        public List<GoogleDriveFileDto> Files { get; set; } = new();
    }
}
