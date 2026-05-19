using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    public class CreateProjectFileDto
    {
        public Guid ProjectId { get; set; }
        public string FileName { get; set; } = string.Empty;
        public string FileType { get; set; } = string.Empty;
        public string MimeType { get; set; } = string.Empty;
        public long FileSize { get; set; }
        public string ExternalFileId { get; set; } = string.Empty;
        public string ExternalPath { get; set; } = string.Empty;
        public string StorageProvider { get; set; } = string.Empty;
        public string? StoragePath { get; set; }
        public string? StreamingUrl { get; set; }
        public string? AssetCategory { get; set; }
        public string? ThumbnailUrl { get; set; }
        public FileMetadataDto? Metadata { get; set; }
    }

    public class UploadFileDto
    {
        public string FileName { get; set; } = string.Empty;
        public string FileType { get; set; } = string.Empty;
        public string MimeType { get; set; } = string.Empty;
        public long FileSize { get; set; }
        public string ExternalFileId { get; set; } = string.Empty;
        public string ExternalPath { get; set; } = string.Empty;
        public string StorageProvider { get; set; } = string.Empty;
        public string? ThumbnailUrl { get; set; }
        public FileMetadataDto? Metadata { get; set; }
    }

    public class FileMetadataDto
    {
        public string? Resolution { get; set; }
        public decimal? FrameRate { get; set; }
        public string? Codec { get; set; }
        public int? AudioChannels { get; set; }
        public decimal? DurationSeconds { get; set; }
    }

    public class UploadNewVersionDto
    {
        public string ExternalFileId { get; set; } = string.Empty;
        public string ExternalPath { get; set; } = string.Empty;
        public long FileSize { get; set; }
        public string? ChangeDescription { get; set; }
    }

    public class ProjectFileDto
    {
        public Guid Id { get; set; }
        public Guid ProjectId { get; set; }
        public string FileName { get; set; } = string.Empty;
        public string FileType { get; set; } = string.Empty;
        public string MimeType { get; set; } = string.Empty;
        public long? FileSize { get; set; }
        public string? ThumbnailUrl { get; set; }
        public string? StreamingUrl { get; set; }
        public string StorageProvider { get; set; } = string.Empty;
        public string ExternalFileId { get; set; } = string.Empty;
        public string ExternalPath { get; set; } = string.Empty;
        public string? StoragePath { get; set; }
        
        // Media metadata
        public decimal? DurationSeconds { get; set; }
        public string? Resolution { get; set; }
        public decimal? FrameRate { get; set; }
        public string? Codec { get; set; }
        public int? AudioChannels { get; set; }
        
        public Guid UploadedBy { get; set; }
        public DateTime UploadedAt { get; set; }
        public DateTime CreatedAt { get; set; }
        public UserDto? UploadedByUser { get; set; }
        public List<FileVersionDto>? Versions { get; set; }
    }

    public class FileVersionDto
    {
        public Guid Id { get; set; }
        public Guid FileId { get; set; }
        public int VersionNumber { get; set; }
        public string ExternalFileId { get; set; } = string.Empty;
        public string ExternalPath { get; set; } = string.Empty;
        public long? FileSize { get; set; }
        public string? ChangeDescription { get; set; }
        public Guid CreatedBy { get; set; }
        public DateTime CreatedAt { get; set; }
        public UserDto? CreatedByUser { get; set; }
    }

    public class GetStreamingUrlDto
    {
        public string Url { get; set; } = string.Empty;
        public DateTime ExpiresAt { get; set; }
    }
}